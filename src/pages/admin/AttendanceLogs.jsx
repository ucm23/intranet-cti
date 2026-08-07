import { useState, useEffect } from 'react';
import {
    LeftOutlined, RightOutlined
} from '@ant-design/icons';
import { get_daily_checks, indexUsers } from '../../api/users/users';
import moment from "moment/moment";
import { AiOutlineClose } from "react-icons/ai";
import { GoogleMap, LoadScript, Marker } from '@react-google-maps/api';
import { ChakraProvider, Modal, ModalOverlay, ModalContent, ModalHeader, ModalFooter, ModalBody, ModalCloseButton, Menu, MenuButton, MenuList, MenuItem, MenuDivider, Button, Box, useDisclosure, FormControl, FormLabel, Input, Textarea, Portal } from '@chakra-ui/react'
import { Calendar as BigCalendar, dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import es from 'date-fns/locale/es';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';

const locales = { es };


const localizer = dateFnsLocalizer({
    format: (date, formatString) => format(date, formatString, { locale: es }),
    parse: (dateString, formatString) => parse(dateString, formatString, new Date(), { locale: es }),
    startOfWeek: () => startOfWeek(new Date(), { locale: es }),
    getDay: (date) => getDay(date),
    locales,
});

const imageToBase64 = async (url) => {
    const response = await fetch(url);
    const blob = await response.blob();

    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
};

const exportChecksToExcel = async ({ data = [], users = [], }) => {
    try {
        const workbook = new ExcelJS.Workbook();

        workbook.creator = 'Grupo CTI';
        workbook.created = new Date();

        const worksheet = workbook.addWorksheet('Reporte de registros', {
            views: [
                {
                    state: 'frozen',
                    ySplit: 6,
                },
            ],
        });

        const logoCtiBase64 = await imageToBase64('/logo-cti.png');
        const logoVictumBase64 = await imageToBase64('/logo-victum.png');

        const logoCtiId = workbook.addImage({
            base64: logoCtiBase64,
            extension: 'png',
        });

        const logoVictumId = workbook.addImage({
            base64: logoVictumBase64,
            extension: 'png',
        });

        worksheet.addImage(logoCtiId, {
            tl: {
                col: 0.2,
                row: 0.3,
            },
            ext: {
                width: 120,
                height: 55,
            },
        });

        worksheet.addImage(logoVictumId, {
            tl: {
                col: 7.5,
                row: 0.3,
            },
            ext: {
                width: 120,
                height: 55,
            },
        });

        worksheet.mergeCells('B1:I2');

        const titleCell = worksheet.getCell('C1');

        titleCell.value = 'REPORTE DE REGISTROS';

        titleCell.font = {
            name: 'Arial',
            size: 18,
            bold: true,
            color: {
                argb: 'FF1F4E78',
            },
        };

        titleCell.alignment = {
            horizontal: 'center',
            vertical: 'middle',
        };

        worksheet.mergeCells('B3:I3');

        const dateCell = worksheet.getCell('C3');

        dateCell.value = `Generado: ${new Date().toLocaleString('es-MX')}`;

        dateCell.font = {
            name: 'Arial',
            size: 10,
            italic: true,
            color: {
                argb: 'FF666666',
            },
        };

        dateCell.alignment = {
            horizontal: 'center',
        };

        worksheet.getRow(1).height = 30;
        worksheet.getRow(2).height = 30;
        worksheet.getRow(3).height = 20;
        worksheet.getRow(4).height = 10;

        worksheet.columns = [
            {
                key: 'number',
                width: 10,
            },
            {
                key: 'user',
                width: 30,
            },
            {
                key: 'role_position',
                width: 30,
            },
            {
                key: 'date',
                width: 15,
            },
            {
                key: 'time',
                width: 15,
            },
            {
                key: 'latitude',
                width: 18,
            },
            {
                key: 'longitude',
                width: 18,
            },
            {
                key: 'accuracy',
                width: 14,
            },
            {
                key: 'ip',
                width: 18,
            },
            {
                key: 'user_agent',
                width: 90,
            },
        ];

        const headerRowNumber = 6;

        const headers = [
            '#',
            'Usuario',
            'Rol',
            'Fecha',
            'Hora',
            'Latitud',
            'Longitud',
            'Precisión',
            'IP',
            'Dispositivo / Navegador',
        ];

        const headerRow = worksheet.getRow(headerRowNumber);

        headers.forEach((header, index) => {
            const cell = headerRow.getCell(index + 1);

            cell.value = header;

            cell.font = {
                bold: true,
                color: {
                    argb: 'FFFFFFFF',
                },
            };

            cell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: {
                    argb: 'FF1F4E78',
                },
            };

            cell.alignment = {
                horizontal: 'center',
                vertical: 'middle',
            };

            cell.border = {
                top: {
                    style: 'thin',
                    color: {
                        argb: 'FFD9E2F3',
                    },
                },
                bottom: {
                    style: 'thin',
                    color: {
                        argb: 'FFD9E2F3',
                    },
                },
                left: {
                    style: 'thin',
                    color: {
                        argb: 'FFD9E2F3',
                    },
                },
                right: {
                    style: 'thin',
                    color: {
                        argb: 'FFD9E2F3',
                    },
                },
            };
        });

        headerRow.height = 28;

        data.forEach((item, index) => {
            const rowNumber = headerRowNumber + 1 + index;
            const row = worksheet.getRow(rowNumber);

            const checkDate = item?.check_date
                ? new Date(item.check_date)
                : null;

            const checkTime = item?.check_time
                ? new Date(item.check_time)
                : null;

            const user = users.find(user => user?.value == item?.user_id);

            row.values = [
                index + 1,
                user?.first_name.trim() || 'Usuario no encontrado',
                (user?.position?.toUpperCase() + ' | ' + user?.role?.toUpperCase()) || '—',
                checkDate ? checkDate.toLocaleDateString('es-MX') : '',
                checkTime ? checkTime.toLocaleTimeString('es-MX', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                })
                    : '',
                item?.latitude ?? '',
                item?.longitude ?? '',
                item?.accuracy ?? '',
                item?.ip_address ?? '',
                item?.user_agent ?? '',
            ];

            row.height = 30;

            row.alignment = {
                vertical: 'middle',
            };

            if (index % 2 !== 0) {
                row.eachCell(cell => {
                    cell.fill = {
                        type: 'pattern',
                        pattern: 'solid',
                        fgColor: {
                            argb: 'FFF2F6FA',
                        },
                    };
                });
            }

            row.eachCell(cell => {
                cell.border = {
                    bottom: {
                        style: 'thin',
                        color: {
                            argb: 'FFE2E8F0',
                        },
                    },
                };
            });

            row.getCell(9).alignment = {
                vertical: 'middle',
                wrapText: true,
            };
        });

        worksheet.autoFilter = {
            from: {
                row: headerRowNumber,
                column: 1,
            },
            to: {
                row: headerRowNumber,
                column: 9,
            },
        };

        const buffer = await workbook.xlsx.writeBuffer();

        const blob = new Blob([buffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });

        const date = new Date().toISOString().slice(0, 10);

        saveAs(blob, `reporte-registros-${date}.xlsx`);

        return true;
    } catch (error) {
        console.error('Error generando Excel:', error);
        throw error;
    }
};

const months = [
    { value: 1, label: 'Enero' },
    { value: 2, label: 'Febrero' },
    { value: 3, label: 'Marzo' },
    { value: 4, label: 'Abril' },
    { value: 5, label: 'Mayo' },
    { value: 6, label: 'Junio' },
    { value: 7, label: 'Julio' },
    { value: 8, label: 'Agosto' },
    { value: 9, label: 'Septiembre' },
    { value: 10, label: 'Octubre' },
    { value: 11, label: 'Noviembre' },
    { value: 12, label: 'Diciembre' },
];

const AttendanceLogs = () => {
    const currentDate = new Date();

    const [checks, setChecks] = useState([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [totalRecords, setTotalRecords] = useState(0);
    const [users, setUsers] = useState([]);
    const [selectedCheck, setSelectedCheck] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [checksUser, setChecksUser] = useState([]);
    const [loadingUser, setLoadingUser] = useState(false);
    const [selectedFilter, setSelectedFilter] = useState(0);

    const [selectedMonth, setSelectedMonth] = useState(
        currentDate.getMonth() + 1
    );

    const [selectedYear, setSelectedYear] = useState(
        currentDate.getFullYear()
    );

    const pageSize = 100;

    const years = Array.from(
        { length: 7 },
        (_, index) => currentDate.getFullYear() - 1 + index
    );

    const selectedFrom = moment({
        year: selectedYear,
        month: selectedMonth - 1,
        day: 1,
    }).format('YYYY-MM-DD');

    const selectedTo = moment({
        year: selectedYear,
        month: selectedMonth - 1,
        day: 1,
    })
        .endOf('month')
        .format('YYYY-MM-DD');

    const {
        isOpen: isOpenCalendar,
        onOpen: onOpenCalendar,
        onClose: onCloseCalendar
    } = useDisclosure();

    const getUsers = async () => {
        try {
            const { status, data } = await indexUsers({});
            if (status) {
                setUsers(data);
            }
        } catch (error) {
            console.error('Error loading users:', error);
        }
    };

    const loadChecks = async (pageNum = 1) => {
        setLoading(true);

        try {
            const response = await get_daily_checks({
                page: pageNum,
                pageSize,
                created_at_start: selectedFrom,
                created_at_end: selectedTo,
            });

            setTotalRecords(
                response?.data?.totalItems || 0
            );

            setChecks(
                response?.data?.data || []
            );
        } catch (error) {
            console.error(
                'Error loading checks:',
                error
            );
        } finally {
            setLoading(false);
        }
    };

    const getDailysByUser = async (user_id) => {
        setLoadingUser(true);

        try {
            const response = await get_daily_checks({
                user_id,
                from: selectedFrom,
                to: selectedTo,
            });

            setChecksUser(
                response?.data?.data || []
            );

            onOpenCalendar();
        } catch (error) {
            console.error(
                'Error loading user checks:',
                error
            );
        } finally {
            setLoadingUser(false);
        }
    };

    const handleExportExcel = async () => {
        try {
            const response = await get_daily_checks({
                page: 1,
                pageSize: totalRecords || pageSize,
                from: selectedFrom,
                to: selectedTo,
            });

            await exportChecksToExcel({
                data: response?.data?.data || [],
                users: users || []
            });
        } catch (error) {
            console.error(
                'Error exportando registros:',
                error
            );
        }
    };

    const calendarEvents = checksUser.map(check => ({
        title: '',
        start: new Date(check?.check_time),
        end: new Date(check?.check_time),
        allDay: false,
        resource: check,
    }));

    const totalPages = Math.ceil(
        totalRecords / pageSize
    );

    const today = moment.utc().format(
        'YYYY-MM-DD'
    );

    useEffect(() => {
        getUsers();
    }, []);

    useEffect(() => {
        loadChecks(page);
    }, [
        page,
        selectedMonth,
        selectedYear
    ]);

    const handleMonthChange = (event) => {
        setPage(1);
        setSelectedMonth(
            Number(event.target.value)
        );
    };

    const handleYearChange = (event) => {
        setPage(1);
        setSelectedYear(
            Number(event.target.value)
        );
    };

    const handlePageChange = (newPage) => {
        if (
            newPage >= 1 &&
            newPage <= totalPages
        ) {
            setPage(newPage);
        }
    };

    const handleRowClick = (check) => {
        setSelectedCheck(check);
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setSelectedCheck(null);
    };

    const getUserInfo = (userId) => {
        return users.find(
            user => user?.id === userId
        );
    };

    const getChecks = (id) => {
        return checks.find(
            check => check?.user_id === id
        );
    };

    const formatTimeWithAmPm = (timestamp) => {
        if (!timestamp) return null;

        return moment(timestamp).format(
            'hh:mm A'
        );
    };

    const formatDate = (timestamp) => {
        if (!timestamp) return null;

        return moment(timestamp).format(
            'DD-MM-YYYY'
        );
    };

    const handleEventClick = (event) => {
        setSelectedCheck(event.resource);
        setShowModal(true);
    };

    const handleSlotSelect = ({
        start,
        end
    }) => {
        console.log({
            start,
            end
        });
    };

    return (
        <div className="mx-auto min-h-screen bg-white content-scroll-auto">

            <div
                className="flex"
                style={{ width: '100%' }}
            >
                <div
                    className="mx-auto pb-8"
                    style={{ flex: '1' }}
                >
                    <div className="flex justify-between items-end m-3">
                        <div>
                            <h3 className="font-headline-lg text-headline-lg text-on-surface mb-1">
                                Registros de Asistencia
                            </h3>

                            <p className="font-body-md text-body-md text-on-surface-variant">
                                Gestionar y monitorear los registros de acceso de los usuarios
                            </p>
                        </div>
                    </div>

                    <div className="mx-3 mb-3 flex flex-wrap items-end justify-between gap-3">

                        <div className="flex flex-wrap items-end gap-3">

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-outline">
                                    Mes
                                </label>

                                <select
                                    value={selectedMonth}
                                    onChange={handleMonthChange}
                                    className="h-10 min-w-[150px] rounded-lg border border-outline-variant/50 bg-white px-3 text-sm text-on-surface outline-none focus:border-primary"
                                >
                                    {months.map(month => (
                                        <option
                                            key={month.value}
                                            value={month.value}
                                        >
                                            {month.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-outline">
                                    Año
                                </label>

                                <select
                                    value={selectedYear}
                                    onChange={handleYearChange}
                                    className="h-10 min-w-[110px] rounded-lg border border-outline-variant/50 bg-white px-3 text-sm text-on-surface outline-none focus:border-primary"
                                >
                                    {years.map(year => (
                                        <option
                                            key={year}
                                            value={year}
                                        >
                                            {year}
                                        </option>
                                    ))}
                                </select>
                            </div>

                        </div>

                        <button
                            onClick={handleExportExcel}
                            disabled={
                                loading ||
                                totalRecords === 0
                            }
                            className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                            style={{ color: 'white' }}
                        >
                            Descargar Excel
                        </button>

                    </div>

                    <div className="flex bg-surface-container-lowest flex-col h-full">

                        <div className="px-6 py-4 border-b border-outline-variant/30 flex items-center justify-between bg-surface-container-low/30 flex-shrink-0">

                            <div className="inline-flex h-11 w-auto items-center justify-center rounded-sm bg-slate-200 p-1">

                                <button
                                    onClick={() =>
                                        setSelectedFilter(0)
                                    }
                                    className={`flex-1 h-full items-center justify-center rounded-sm transition-all duration-200 px-3 ${selectedFilter === 0
                                        ? 'bg-white shadow-sm'
                                        : 'bg-transparent hover:bg-slate-300/50'
                                        }`}
                                >
                                    <span
                                        className={`text-sm font-semibold whitespace-nowrap ${selectedFilter === 0
                                            ? 'text-blue-600'
                                            : 'text-slate-600'
                                            }`}
                                    >
                                        LISTA
                                    </span>
                                </button>

                                <button
                                    onClick={() =>
                                        setSelectedFilter(1)
                                    }
                                    className={`flex-1 h-full items-center justify-center rounded-sm transition-all duration-200 px-3 ${selectedFilter === 1
                                        ? 'bg-white shadow-sm'
                                        : 'bg-transparent hover:bg-slate-300/50'
                                        }`}
                                >
                                    <span
                                        className={`text-sm font-semibold whitespace-nowrap ${selectedFilter === 1
                                            ? 'text-blue-600'
                                            : 'text-slate-600'
                                            }`}
                                    >
                                        HOY
                                    </span>
                                </button>

                                <button
                                    onClick={() =>
                                        setSelectedFilter(2)
                                    }
                                    className={`flex-1 h-full items-center justify-center rounded-sm transition-all duration-200 px-3 ${selectedFilter === 2
                                        ? 'bg-white shadow-sm'
                                        : 'bg-transparent hover:bg-slate-300/50'
                                        }`}
                                >
                                    <span
                                        className={`text-sm font-semibold whitespace-nowrap ${selectedFilter === 2
                                            ? 'text-blue-600'
                                            : 'text-slate-600'
                                            }`}
                                    >
                                        POR USUARIOS
                                    </span>
                                </button>

                            </div>

                            {selectedFilter === 0 && (
                                <div className="flex gap-2">

                                    <button
                                        onClick={() =>
                                            handlePageChange(
                                                page - 1
                                            )
                                        }
                                        disabled={
                                            page === 1
                                        }
                                        className="px-3 py-1.5 border border-outline-variant/50 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                                    >
                                        <LeftOutlined className="text-xs" />
                                        Anterior
                                    </button>

                                    <span className="px-3 py-1.5 text-sm font-medium">
                                        Página {page} de {totalPages || 1}
                                    </span>

                                    <button
                                        onClick={() =>
                                            handlePageChange(
                                                page + 1
                                            )
                                        }
                                        disabled={
                                            page === totalPages ||
                                            totalPages === 0
                                        }
                                        className="px-3 py-1.5 bg-primary text-on-primary rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                                        style={{ color: 'white' }}
                                    >
                                        Siguiente
                                        <RightOutlined className="text-xs" />
                                    </button>

                                </div>
                            )}

                        </div>

                        <div className="flex-1 overflow-y-auto min-h-0">

                            <table className="w-full text-left border-collapse">

                                <thead>
                                    <tr className="bg-surface-container-low/50">

                                        <th className="px-6 py-4 font-semibold text-xs text-outline uppercase tracking-wider">
                                            Nombre
                                        </th>

                                        <th className="px-6 py-4 font-semibold text-xs text-outline uppercase tracking-wider">
                                            Correo
                                        </th>

                                        <th className="px-6 py-4 font-semibold text-xs text-outline uppercase tracking-wider">
                                            Rol
                                        </th>

                                        <th className="px-6 py-4 font-semibold text-xs text-outline uppercase tracking-wider">
                                            Fecha
                                        </th>

                                        {selectedFilter !== 2 && (
                                            <th className="px-6 py-4 font-semibold text-xs text-outline uppercase tracking-wider">
                                                Hora
                                            </th>
                                        )}

                                    </tr>
                                </thead>

                                {!loading &&
                                    checks.length > 0 &&
                                    users.length > 0 ? (

                                    <tbody className="divide-y divide-outline-variant/20">
                                        {selectedFilter === 0 &&
                                            checks.map(check => {
                                                const user =
                                                    getUserInfo(
                                                        check?.user_id
                                                    );

                                                return (
                                                    <tr
                                                        key={`key-logs-${check?.id}`}
                                                        onClick={() =>
                                                            handleRowClick(
                                                                check
                                                            )
                                                        }
                                                        className="hover:bg-surface-container-low transition-colors group cursor-pointer"
                                                    >
                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center gap-3">

                                                                <img
                                                                    src={
                                                                        check?.photo_url ||
                                                                        './img/default-user.png'
                                                                    }
                                                                    alt={
                                                                        user?.first_name
                                                                    }
                                                                    className="w-10 h-10 rounded-full object-cover bg-surface-container"
                                                                    onError={(e) => {
                                                                        e.target.src =
                                                                            './img/default-user.png';
                                                                    }}
                                                                    loading="lazy"
                                                                />

                                                                <span className="font-medium text-on-surface">
                                                                    {user
                                                                        ? user.first_name
                                                                        : 'Usuario no encontrado'}
                                                                </span>

                                                            </div>
                                                        </td>

                                                        <td className="px-6 py-4 text-sm text-on-surface-variant">
                                                            {user?.email || '—'}
                                                        </td>

                                                        <td className="px-6 py-4">
                                                            <span className="text-xs font-semibold bg-primary/10 text-primary py-1">
                                                                {user?.role?.toUpperCase() || '—'}
                                                            </span>

                                                            <div className="flex text-xs font-medium text-green-600 mt-1">
                                                                {user?.position?.toUpperCase() || '—'}
                                                            </div>
                                                        </td>

                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center gap-1.5 text-xs font-medium">
                                                                {formatDate(
                                                                    check?.check_time
                                                                )}
                                                            </div>
                                                        </td>

                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center gap-1.5 text-xs font-medium">
                                                                {formatTimeWithAmPm(
                                                                    check?.check_time
                                                                )}
                                                            </div>
                                                        </td>

                                                    </tr>
                                                );
                                            })}

                                        {selectedFilter === 1 &&
                                            checks
                                                .filter(check =>
                                                    moment
                                                        .utc(
                                                            check?.check_date
                                                        )
                                                        .format(
                                                            'YYYY-MM-DD'
                                                        ) === today
                                                )
                                                .map(check => {
                                                    const user =
                                                        getUserInfo(
                                                            check?.user_id
                                                        );

                                                    return (
                                                        <tr
                                                            key={`key-logs-${check?.id}`}
                                                            onClick={() =>
                                                                handleRowClick(
                                                                    check
                                                                )
                                                            }
                                                            className="hover:bg-surface-container-low transition-colors group cursor-pointer"
                                                        >
                                                            <td className="px-6 py-4">
                                                                <div className="flex items-center gap-3">

                                                                    <img
                                                                        src={
                                                                            check?.photo_url ||
                                                                            './img/default-user.png'
                                                                        }
                                                                        alt={
                                                                            user?.first_name
                                                                        }
                                                                        className="w-10 h-10 rounded-full object-cover bg-surface-container"
                                                                        onError={(e) => {
                                                                            e.target.src =
                                                                                './img/default-user.png';
                                                                        }}
                                                                        loading="lazy"
                                                                    />

                                                                    <span className="font-medium text-on-surface">
                                                                        {user
                                                                            ? user.first_name
                                                                            : 'Usuario no encontrado'}
                                                                    </span>

                                                                </div>
                                                            </td>

                                                            <td className="px-6 py-4 text-sm text-on-surface-variant">
                                                                {user?.email || '—'}
                                                            </td>

                                                            <td className="px-6 py-4">
                                                                <span className="text-xs font-semibold bg-primary/10 text-primary py-1">
                                                                    {user?.role?.toUpperCase() || '—'}
                                                                </span>

                                                                <div className="flex text-xs font-medium text-green-600 mt-1">
                                                                    {user?.position?.toUpperCase() || '—'}
                                                                </div>
                                                            </td>

                                                            <td className="px-6 py-4">
                                                                {formatDate(
                                                                    check?.check_time
                                                                )}
                                                            </td>

                                                            <td className="px-6 py-4">
                                                                {formatTimeWithAmPm(
                                                                    check?.check_time
                                                                )}
                                                            </td>

                                                        </tr>
                                                    );
                                                })}

                                        {selectedFilter === 2 &&
                                            users.map(item => {
                                                const check =
                                                    getChecks(
                                                        item?.id
                                                    );

                                                return (
                                                    <tr
                                                        key={`key-logs-${item?.id}`}
                                                        onClick={() =>
                                                            getDailysByUser(
                                                                item?.id
                                                            )
                                                        }
                                                        className="hover:bg-surface-container-low transition-colors group cursor-pointer"
                                                    >
                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center gap-3">

                                                                <img
                                                                    src={
                                                                        check?.photo_url ||
                                                                        './img/default-user.png'
                                                                    }
                                                                    alt={
                                                                        item?.first_name
                                                                    }
                                                                    className="w-10 h-10 rounded-full object-cover bg-surface-container"
                                                                    onError={(e) => {
                                                                        e.target.src =
                                                                            './img/default-user.png';
                                                                    }}
                                                                    loading="lazy"
                                                                />

                                                                <span className="font-medium text-on-surface">
                                                                    {item?.first_name}
                                                                </span>

                                                            </div>
                                                        </td>

                                                        <td className="px-6 py-4 text-sm text-on-surface-variant">
                                                            {item?.email || '—'}
                                                        </td>

                                                        <td className="px-6 py-4">
                                                            <span className="text-xs font-semibold bg-primary/10 text-primary py-1">
                                                                {item?.role?.toUpperCase() || '—'}
                                                            </span>

                                                            <div className="flex text-xs font-medium text-green-600 mt-1">
                                                                {item?.position?.toUpperCase() || '—'}
                                                            </div>
                                                        </td>

                                                        <td className="px-6 py-4">
                                                            <div
                                                                className={`flex items-center gap-1.5 text-xs font-medium ${moment
                                                                    .utc(
                                                                        check?.check_date
                                                                    )
                                                                    .format(
                                                                        'YYYY-MM-DD'
                                                                    ) ===
                                                                    today
                                                                    ? 'text-green-600'
                                                                    : 'text-on-surface'
                                                                    }`}
                                                            >
                                                                {formatDate(
                                                                    check?.check_time
                                                                )}{' '}
                                                                {formatTimeWithAmPm(
                                                                    check?.check_time
                                                                )}
                                                            </div>
                                                        </td>

                                                    </tr>
                                                );
                                            })}

                                    </tbody>

                                ) : !loading &&
                                    checks.length === 0 ? (

                                    <tbody>
                                        <tr>
                                            <td
                                                colSpan="5"
                                                className="px-6 py-12 text-center text-on-surface-variant"
                                            >
                                                No se encontraron registros de asistencia
                                            </td>
                                        </tr>
                                    </tbody>

                                ) : (

                                    <tbody>
                                        <tr>
                                            <td
                                                colSpan="5"
                                                className="px-6 py-12 text-center text-on-surface-variant"
                                            >
                                                Cargando registros...
                                            </td>
                                        </tr>
                                    </tbody>

                                )}

                            </table>

                        </div>
                    </div>

                </div>
            </div>

            {showModal && selectedCheck && (
                <div
                    className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
                    onClick={closeModal}
                >
                    <div
                        className="rounded-sm max-w-2xl w-full max-h-[90vh]"
                        onClick={(e) =>
                            e.stopPropagation()
                        }
                    >
                        <div className="sticky top-0 bg-white border-b border-outline-variant/30 px-6 py-2.5 flex justify-between items-center">

                            <h3 className="text-xl font-semibold text-on-surface">
                                Detalles del Registro
                            </h3>

                            <button
                                onClick={closeModal}
                                className="text-outline hover:text-primary transition-colors"
                            >
                                <AiOutlineClose className="w-5 h-5" />
                            </button>

                        </div>

                        <div className="p-4 space-y-3 bg-white overflow-y-auto">

                            {(() => {
                                const user =
                                    getUserInfo(
                                        selectedCheck?.user_id
                                    );

                                return (
                                    <>
                                        <div className="flex gap-4 pb-2 border-b border-outline-variant/30">

                                            <img
                                                src={
                                                    selectedCheck?.photo_url ||
                                                    './img/default-user.png'
                                                }
                                                alt={
                                                    user?.first_name
                                                }
                                                className="w-20 h-20 rounded-full object-cover"
                                                onError={(e) => {
                                                    e.target.src =
                                                        './img/default-user.png';
                                                }}
                                                loading="lazy"
                                            />

                                            <div className="flex justify-center flex-col gap-1">

                                                <h4 className="text-lg font-semibold">
                                                    {user
                                                        ? user.first_name
                                                        : 'Usuario no encontrado'}
                                                </h4>

                                                <p className="text-sm">
                                                    Email: {user?.email || '—'}
                                                </p>

                                                <p className="text-sm">
                                                    Tel: {user?.phone || '—'}
                                                </p>

                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-1.2">

                                            <div>
                                                <label className="text-xs text-outline uppercase tracking-wider">
                                                    Rol
                                                </label>

                                                <p className="text-sm font-medium text-on-surface mt-1">
                                                    {user?.role?.toUpperCase() || '—'}
                                                </p>
                                            </div>

                                            <div>
                                                <label className="text-xs text-outline uppercase tracking-wider">
                                                    Posición
                                                </label>

                                                <p className="text-sm font-medium text-on-surface mt-1">
                                                    {user?.position?.toUpperCase() || '—'}
                                                </p>
                                            </div>

                                            <div>
                                                <label className="text-xs text-outline uppercase tracking-wider">
                                                    Fecha de Registro
                                                </label>

                                                <p className="text-sm font-medium text-on-surface mt-1">
                                                    {formatDate(
                                                        selectedCheck?.check_time
                                                    )}
                                                </p>
                                            </div>

                                            <div>
                                                <label className="text-xs text-outline uppercase tracking-wider">
                                                    Hora de Registro
                                                </label>

                                                <p className="text-sm font-medium text-on-surface mt-1">
                                                    {formatTimeWithAmPm(
                                                        selectedCheck?.check_time
                                                    )}
                                                </p>
                                            </div>

                                            <div className="col-span-2">
                                                <label className="text-xs text-outline uppercase tracking-wider">
                                                    Desde
                                                </label>

                                                <p className="text-sm font-medium text-on-surface mt-1">
                                                    {selectedCheck?.user_agent || '—'}
                                                </p>

                                                <p className="text-sm font-medium">
                                                    IP PUBLICA:{' '}
                                                    <strong>
                                                        {selectedCheck?.ip_address || '—'}
                                                    </strong>
                                                </p>
                                            </div>

                                            <div className="col-span-2">

                                                <label className="text-xs text-outline uppercase tracking-wider mb-2 block">
                                                    Ubicación del Registro
                                                </label>

                                                <div
                                                    className="mt-2 rounded-sm overflow-hidden border border-outline-variant/30"
                                                    style={{
                                                        height: '235px'
                                                    }}
                                                >
                                                    <LoadScript googleMapsApiKey="AIzaSyBjgHYkHaOw-ZVdT3rBVrfBRUdS33rKQDM">
                                                        <GoogleMap
                                                            mapContainerStyle={{
                                                                width: '100%',
                                                                height: '100%'
                                                            }}
                                                            center={{
                                                                lat:
                                                                    parseFloat(
                                                                        selectedCheck?.latitude
                                                                    ) ||
                                                                    18.268422,
                                                                lng:
                                                                    parseFloat(
                                                                        selectedCheck?.longitude
                                                                    ) ||
                                                                    -97.157991
                                                            }}
                                                            zoom={15}
                                                            options={{
                                                                zoomControl: true,
                                                                mapTypeControl: false,
                                                                streetViewControl: false,
                                                                fullscreenControl: true
                                                            }}
                                                        >
                                                            <Marker
                                                                position={{
                                                                    lat:
                                                                        parseFloat(
                                                                            selectedCheck?.latitude
                                                                        ) ||
                                                                        18.268422,
                                                                    lng:
                                                                        parseFloat(
                                                                            selectedCheck?.longitude
                                                                        ) ||
                                                                        -97.157991
                                                                }}
                                                                title="Ubicación del registro"
                                                            />
                                                        </GoogleMap>

                                                    </LoadScript>
                                                </div>
                                            </div>

                                        </div>
                                    </>
                                );
                            })()}

                        </div>
                    </div>
                </div>
            )}

            <Modal
                closeOnOverlayClick={false}
                isOpen={isOpenCalendar}
                onClose={onCloseCalendar}
                isCentered
                scrollBehavior="outside"
                size="2xl"
            >
                <ModalOverlay />

                <ModalContent maxW="900px">

                    <ModalHeader>
                        Registros de{' '}
                        {users.find(
                            user =>
                                user.id ===
                                checksUser[0]?.user_id
                        )?.first_name || 'Usuario'}
                    </ModalHeader>

                    <ModalCloseButton />

                    <ModalBody>

                        {loadingUser ? (
                            <Box
                                height="500px"
                                width="100%"
                                display="flex"
                                alignItems="center"
                                justifyContent="center"
                            >
                                Cargando...
                            </Box>
                        ) : (
                            <Box
                                height="500px"
                                width="100%"
                            >
                                <BigCalendar
                                    selectable
                                    localizer={localizer}
                                    events={calendarEvents}
                                    startAccessor="start"
                                    endAccessor="end"
                                    style={{
                                        width: '100%',
                                        height: '100%',
                                        fontSize: '11px'
                                    }}
                                    defaultView="month"
                                    onSelectSlot={
                                        handleSlotSelect
                                    }
                                    onSelectEvent={
                                        handleEventClick
                                    }
                                    views={['month']}
                                    messages={{
                                        today: 'Hoy',
                                        previous: 'Anterior',
                                        next: 'Siguiente',
                                        month: 'Mes',
                                        week: 'Semana',
                                        day: 'Día',
                                        agenda: 'Agenda',
                                        date: 'Fecha',
                                        time: 'Hora',
                                        event: 'Evento',
                                        noEventsInRange:
                                            'No hay eventos en este rango.'
                                    }}
                                    className="custom-calendar"
                                />
                            </Box>
                        )}

                    </ModalBody>

                </ModalContent>
            </Modal>

        </div>
    );
};

export default AttendanceLogs;
